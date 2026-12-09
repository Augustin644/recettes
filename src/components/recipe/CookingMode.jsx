import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import Icon from "../ui/Icon";

const fmtTimer = (s) => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;

const norm = (s) =>
  (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function CookingMode({ recipe, ingredients = [], portions, onClose }) {
  const { timerCtx, addToast } = useApp();
  const steps = Array.isArray(recipe.steps) ? recipe.steps.filter((s) => s && s.text) : [];
  const [index, setIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const wakeRef = useRef(null);

  const total = steps.length;
  const isFirst = index === 0;
  const isLast = index >= total - 1;
  const current = steps[index];

  const go = (delta) => {
    setShowAll(false);
    setIndex((i) => Math.min(total - 1, Math.max(0, i + delta)));
  };

  const finish = () => {
    addToast("Bon appétit !", "success");
    onClose();
  };

  /* Ingrédients mentionnés dans l'étape courante */
  const stepIngredients = (() => {
    if (!current) return [];
    const t = norm(current.text);
    return ingredients.filter((ing) => {
      const words = norm(ing.name).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      return words.some((w) => new RegExp(`(^|[^a-z])${w}`).test(t));
    });
  })();

  const listed = stepIngredients.length > 0 ? stepIngredients : ingredients;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); isLast ? finish() : go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "Escape") { onClose(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    let cancelled = false;
    if (navigator.wakeLock?.request) {
      navigator.wakeLock.request("screen")
        .then((lock) => { if (cancelled) lock.release(); else wakeRef.current = lock; })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      try { wakeRef.current?.release(); } catch {}
      wakeRef.current = null;
    };
  }, []);

  const startTimer = () => {
    if (current?.timer) timerCtx.start(current.timer, `${recipe.name} — étape ${index + 1}`);
  };

  return (
    <div className="cooking" role="dialog" aria-modal="true" aria-label={`Cuisson de ${recipe.name}`}>
      <div className="cooking__top">
        <span className="cooking__recipe">
          {recipe.name}
          {portions ? ` · ${portions} pers.` : ""}
        </span>
        <button type="button" className="cooking__close" onClick={onClose} aria-label="Quitter le mode cuisson">
          <Icon name="x" size={18} />
        </button>
      </div>

      <div className="cooking__progress" aria-hidden="true">
        <div className="cooking__progress-fill" style={{ width: `${total ? ((index + 1) / total) * 100 : 0}%` }} />
      </div>

      {total === 0 ? (
        <div className="cooking__body">
          <p className="cooking__step">Cette recette n'a pas encore d'étapes.</p>
        </div>
      ) : (
        <>
          <div className="cooking__body">
            <div className="cooking__count">Étape {index + 1} / {total}</div>
            <p className="cooking__step" key={index}>{current.text}</p>

            {/* Ingrédients de l'étape : dosés, toujours sous les yeux */}
            {ingredients.length > 0 && (
              <div className="step-ing">
                <div className="step-ing__head">
                  <span className="step-ing__label">
                    {stepIngredients.length > 0 ? "Ingrédients de cette étape" : "Ingrédients"}
                  </span>
                  {ingredients.length > listed.length && (
                    <button
                      type="button"
                      className="step-ing__toggle"
                      onClick={() => setShowAll((v) => !v)}
                      aria-expanded={showAll}
                    >
                      {showAll ? "Réduire" : `Tout voir (${ingredients.length})`}
                      <Icon name={showAll ? "chevronDown" : "chevronRight"} size={14} />
                    </button>
                  )}
                </div>
                <ul className="step-ing__list">
                  {(showAll ? ingredients : listed).map((ing, i) => (
                    <li key={i} className="step-ing__item">
                      <span className="step-ing__qty">{ing.qty}</span>
                      <span className="step-ing__name">{ing.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {current.timer ? (
              <button type="button" className="cooking__timer" onClick={startTimer}>
                <Icon name="timer" size={16} /> Lancer le minuteur · {fmtTimer(current.timer)}
              </button>
            ) : null}
          </div>

          <div className="cooking__footer">
            <button
              type="button"
              className="cooking__navbtn cooking__navbtn--prev"
              onClick={() => go(-1)}
              disabled={isFirst}
              aria-label="Étape précédente"
            >
              <Icon name="arrowLeft" size={16} /> Précédent
            </button>

            <div className="cooking__dots" aria-hidden="true">
              {steps.map((_, i) => (
                <span
                  key={i}
                  className={`cooking__dot ${i < index ? "done" : ""} ${i === index ? "current" : ""}`}
                />
              ))}
            </div>

            {isLast ? (
              <button type="button" className="cooking__navbtn cooking__navbtn--next" onClick={finish}>
                Terminer <Icon name="check" size={16} />
              </button>
            ) : (
              <button type="button" className="cooking__navbtn cooking__navbtn--next" onClick={() => go(1)} aria-label="Étape suivante">
                Suivant <Icon name="arrowRight" size={16} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
