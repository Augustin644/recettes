import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { allBooks, recipesForBook, BOOK_ICONS, BOOK_COLORS } from "../lib/books";
import { CAT_LIST } from "../lib/constants";
import Icon from "../components/ui/Icon";

export default function LibraryPage() {
  const navigate = useNavigate();
  const { myRecipes, myBooks, addBook, addToast } = useApp();

  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState("");
  const [icon, setIcon] = useState("book");
  const [color, setColor] = useState(BOOK_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const books = useMemo(() => allBooks(myBooks), [myBooks]);
  const counts = useMemo(
    () => Object.fromEntries(books.map((b) => [b.id, recipesForBook(myRecipes, b).length])),
    [myRecipes, books]
  );

  const createBook = async () => {
    const name = label.trim();
    if (!name) return;
    const exists =
      books.some((b) => b.label.toLowerCase() === name.toLowerCase()) ||
      CAT_LIST.some((c) => c.toLowerCase() === name.toLowerCase());
    if (exists) { addToast("Ce thème existe déjà", "error"); return; }
    setBusy(true);
    try {
      await addBook({ id: `b-${Date.now()}`, label: name, icon, color });
      setCreating(false);
      setLabel("");
      setIcon("book");
      setColor(BOOK_COLORS[0]);
    } finally { setBusy(false); }
  };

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
        <button className="btn btn--primary" onClick={() => navigate("/ajouter")}>
          <Icon name="plus" size={18} stroke={2} /> Nouvelle recette
        </button>
      </div>

      <div className="bookshelf">
        {books.map((book) => (
          <Link
            key={book.id}
            to={`/livre/${book.id}`}
            className="book-card"
            style={{ "--book": book.color }}
          >
            <span className="book-card__icon"><Icon name={book.icon} size={22} /></span>
            <span className="book-card__title">{book.label}</span>
            <span className="book-card__count">
              {counts[book.id]} recette{counts[book.id] > 1 ? "s" : ""}
            </span>
          </Link>
        ))}

        <button className="book-card book-card--new" onClick={() => setCreating(true)}>
          <span className="book-card__icon"><Icon name="plus" size={22} /></span>
          <span className="book-card__title">Créer un livre</span>
          <span className="book-card__count">Thème personnalisé</span>
        </button>
      </div>

      {creating && (
        <div className="overlay" onClick={() => setCreating(false)}>
          <div className="sheet" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="sheet__grab" />
            <div className="sheet__head">
              <div>
                <div className="eyebrow">Bibliothèque</div>
                <div className="page-title" style={{ fontSize: "var(--step-2)" }}>Nouveau livre</div>
              </div>
              <button className="icon-btn" onClick={() => setCreating(false)} aria-label="Fermer"><Icon name="x" size={16} /></button>
            </div>
            <div className="sheet__body">
              <div className="field">
                <label className="field__label">Thème du livre</label>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Ex : Recettes de famille, Batch cooking…"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && createBook()}
                />
              </div>
              <div className="field">
                <label className="field__label">Icône</label>
                <div className="book-picker">
                  {BOOK_ICONS.map((i) => (
                    <button
                      key={i}
                      type="button"
                      className={`book-picker__opt ${icon === i ? "active" : ""}`}
                      onClick={() => setIcon(i)}
                      aria-pressed={icon === i}
                    >
                      <Icon name={i} size={20} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label className="field__label">Couleur</label>
                <div className="book-picker">
                  {BOOK_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`book-picker__swatch ${color === c ? "active" : ""}`}
                      style={{ background: c }}
                      onClick={() => setColor(c)}
                      aria-label={`Couleur ${c}`}
                      aria-pressed={color === c}
                    />
                  ))}
                </div>
              </div>
              <button className="btn btn--primary btn--block" disabled={busy || !label.trim()} onClick={createBook}>
                <Icon name="plus" size={17} /> Créer le livre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
