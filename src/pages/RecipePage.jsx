import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useApp } from "../context/AppContext";
import { formatTime } from "../lib/constants";
import { exportRecipeToPDF } from "../lib/utils";
import { enrichRecipeNutrition, hasApiKey } from "../lib/ai";
import { healthTone, buildNutrition, macroForMeal } from "../lib/nutrition";
import RecipeForm from "../components/recipe/RecipeForm";
import CookingMode from "../components/recipe/CookingMode";
import AddToPlanSheet from "../components/planning/AddToPlanSheet";
import DiffDots from "../components/ui/DiffDots";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";

export default function RecipePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const {
    myRecipes, user, favIds, toggleFavorite,
    timerCtx, updateRecipe, deleteRecipe, addToast,
    saveEnrichedNutrition, clearNutrition, createHealthyVariant, addMealToPlan,
  } = useApp();

  const [recipe, setRecipe] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [mult, setMult] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [editing, setEditing] = useState(params.get('edit') === '1');
  const [showPlanSheet, setShowPlanSheet] = useState(false);
  const [showCooking, setShowCooking] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [showNutriManual, setShowNutriManual] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nutriForm, setNutriForm] = useState({ kcal: '', protein: '', carbs: '', fat: '' });

  useEffect(() => {
    const known = myRecipes.find(r => r.id === id);
    if (known) { setRecipe(known); return; }
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'recipes', id));
        if (snap.exists()) setRecipe({ id: snap.id, ...snap.data() });
        else setNotFound(true);
      } catch { setNotFound(true); }
    })();
  }, [id, myRecipes]);

  const isOwner = recipe?.ownerId === user?.uid;
  const isFav = recipe ? favIds.includes(recipe.id) : false;
  const portions = recipe ? Math.round((recipe.portions || 1) * mult) : 0;
  const n = recipe?.nutrition || null;
  const hasSteps = (recipe?.steps || []).some(s => s && s.text);

  const changeMult = d => {
    if (!recipe?.portions) return;
    const np = recipe.portions * mult + d;
    if (np < 1) return;
    setMult(np / recipe.portions);
  };

  const fmtQty = qty => {
    if (typeof qty !== 'string') return qty;
    if (mult === 1) return qty;
    const num = parseFloat(qty);
    if (isNaN(num)) return qty;
    return qty.replace(/[\d.]+/, v => Math.round(parseFloat(v) * mult * 10) / 10);
  };

  const handleExport = async () => {
    setMenuOpen(false);
    setExporting(true);
    try { await exportRecipeToPDF(recipe); }
    catch (e) { alert("Erreur lors de la génération PDF : " + e.message); }
    finally { setExporting(false); }
  };

  /* ── Enrichissement ────────────────────────────────────────────────── */
  const doEnrich = async () => {
    setMenuOpen(false);
    setEnriching(true);
    try {
      const raw = await enrichRecipeNutrition(recipe);
      const built = buildNutrition(raw, recipe.portions || 4);
      await saveEnrichedNutrition(recipe.id, built);
      setRecipe(r => ({ ...r, nutrition: built }));
    } catch (e) {
      addToast(e.message, 'error');
    } finally { setEnriching(false); }
  };

  const doManualNutri = async () => {
    const k = parseFloat(nutriForm.kcal) || 0;
    const p = parseFloat(nutriForm.protein) || 0;
    const c = parseFloat(nutriForm.carbs) || 0;
    const f = parseFloat(nutriForm.fat) || 0;
    const built = {
      source: 'manual',
      ingredients: null,
      perServing: { kcal: k, protein: p, carbs: c, fat: f },
      per100g: null,
      healthScore: null,
      healthNote: '',
      adaptations: [],
    };
    await saveEnrichedNutrition(recipe.id, built);
    setRecipe(r => ({ ...r, nutrition: built }));
    setShowNutriManual(false);
  };

  const doClearNutri = async () => {
    if (!window.confirm('Supprimer les données nutritionnelles ?')) return;
    await clearNutrition(recipe.id);
    setRecipe(r => ({ ...r, nutrition: null }));
  };

  const doCreateVariant = async (adaptation) => {
    const newId = await createHealthyVariant(recipe, [adaptation]);
    if (newId) navigate(`/recette/${newId}`);
  };

  const doCreateFullVariant = async () => {
    setMenuOpen(false);
    if (!n?.adaptations?.length) return;
    const newId = await createHealthyVariant(recipe, n.adaptations);
    if (newId) navigate(`/recette/${newId}`);
  };

  if (notFound) {
    return (
      <div className="app-main">
        <EmptyState emoji="🍽️" title="Recette introuvable" text="Elle a peut-être été supprimée.">
          <button className="btn btn--primary" onClick={() => navigate('/')}>Retour à la bibliothèque</button>
        </EmptyState>
      </div>
    );
  }

  if (!recipe) {
    return <div className="app-main"><EmptyState emoji="⟳" title="Chargement de la fiche…" /></div>;
  }

  if (editing) {
    return (
      <RecipeForm
        title="Modifier les données de la fiche"
        initial={recipe}
        recipeId={recipe.id}
        onSave={(data) => updateRecipe(recipe.id, data)}
        onClose={() => { setEditing(false); navigate(`/recette/${recipe.id}`, { replace: true }); }}
      />
    );
  }

  const handleDelete = async () => {
    setMenuOpen(false);
    if (!window.confirm(`Supprimer « ${recipe.name} » ?`)) return;
    const ok = await deleteRecipe(recipe.id, recipe.ownerId);
    if (ok) navigate('/');
  };

  const tone = n?.healthScore != null ? healthTone(n.healthScore) : null;
  const scaledIngredients = (recipe.ingredients || []).map(ing => ({ ...ing, qty: fmtQty(ing.qty) }));

  return (
    <div className="app-main" style={{ maxWidth: 680 }}>
      {/* Barre haute : retour + actions */}
      <div className="recipe-topbar">
        <button className="icon-btn icon-btn--ghost" onClick={() => navigate(-1)} aria-label="Retour">
          <Icon name="arrowLeft" size={20} />
        </button>
        <div className="recipe-topbar__menu">
          <button
            className="icon-btn icon-btn--ghost"
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Plus d'actions"
            aria-expanded={menuOpen}
          >
            <Icon name="dots" size={20} />
          </button>
          {menuOpen && (
            <>
              <div className="menu-scrim" onClick={() => setMenuOpen(false)} />
              <div className="recipe-menu" role="menu">
                <button role="menuitem" onClick={() => { toggleFavorite(recipe.id); setMenuOpen(false); }}>
                  <Icon name="heart" size={17} fill={isFav ? 'currentColor' : 'none'} />
                  {isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                </button>
                <button role="menuitem" onClick={() => { setMenuOpen(false); setShowPlanSheet(true); }}>
                  <Icon name="calendar" size={17} /> Ajouter au planning
                </button>
                <button role="menuitem" onClick={handleExport} disabled={exporting}>
                  <Icon name="download" size={17} /> {exporting ? 'Export en cours…' : 'Exporter en PDF'}
                </button>
                {isOwner && (
                  <>
                    <div className="recipe-menu__sep" />
                    <button role="menuitem" onClick={() => { setMenuOpen(false); setEditing(true); navigate(`/recette/${recipe.id}?edit=1`, { replace: true }); }}>
                      <Icon name="pencil" size={17} /> Modifier la recette
                    </button>
                    {n?.adaptations?.length > 0 && (
                      <button role="menuitem" onClick={doCreateFullVariant}>
                        <Icon name="sparkles" size={17} /> Améliorer (variante saine)
                      </button>
                    )}
                    {!n && hasApiKey() && (
                      <button role="menuitem" onClick={doEnrich} disabled={enriching}>
                        <Icon name="sparkles" size={17} /> {enriching ? 'Analyse en cours…' : 'Améliorer (analyse IA)'}
                      </button>
                    )}
                    <div className="recipe-menu__sep" />
                    <button role="menuitem" className="recipe-menu__danger" onClick={handleDelete}>
                      <Icon name="trash" size={17} /> Supprimer
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Hero */}
      <div className={`recipe-hero ${recipe.photoURL ? 'recipe-hero--photo' : ''}`}>
        {recipe.photoURL ? (
          <img src={recipe.photoURL} alt={recipe.name} />
        ) : (
          <div className="recipe-hero__emoji" style={{ paddingTop: 'var(--space-l)' }}>{recipe.emoji || '🍽️'}</div>
        )}
        {recipe.photoURL && <div className="recipe-hero__scrim" />}
        <div className="recipe-hero__content">
          <div className="recipe-hero__cat">{recipe.cat}</div>
          <h1 className="recipe-hero__name">{recipe.name}</h1>
          <div className="recipe-meta">
            {recipe.time != null && (
              <span className="recipe-meta__item"><Icon name="clock" size={15} /> {formatTime(recipe.time)}</span>
            )}
            <span className="recipe-meta__item">{recipe.portions} pers.</span>
            <span className="recipe-meta__item"><DiffDots diff={recipe.diff} /></span>
            {n?.perServing?.protein > 0 && (
              <span className="recipe-meta__item"><Icon name="flame" size={15} /> {n.perServing.protein} g prot.</span>
            )}
          </div>
        </div>
      </div>

      {/* Bouton Lancer — le geste principal */}
      <button
        className="btn btn--primary btn--block btn--lg"
        style={{ marginTop: 'var(--space-s)' }}
        onClick={() => setShowCooking(true)}
        disabled={!hasSteps}
      >
        <Icon name="play" size={18} fill="currentColor" stroke={0} /> Lancer la recette
      </button>

      {/* ── Nutrition ─────────────────────────────────────────────────── */}
      <div className="nutrition-card" style={{ marginTop: 'var(--space-m)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
          <div className="section-title" style={{ margin: 0 }}>Valeurs nutritionnelles</div>
          {isOwner && n && n.source !== 'manual' && (
            <button className="btn btn--ghost btn--sm" onClick={doClearNutri} title="Retirer l'enrichissement">
              <Icon name="trash" size={15} />
            </button>
          )}
        </div>

        {!n ? (
          <div className="nutrition-empty">
            <span>
              {isOwner
                ? (hasApiKey() ? 'Enrichissez cette fiche pour calculer les macros et le score santé.' : 'Ajoutez les valeurs nutritionnelles manuellement pour activer le suivi.')
                : "Cette fiche n'a pas encore de valeurs nutritionnelles."}
            </span>
            {isOwner && (
              <button className="btn btn--secondary btn--sm" onClick={() => hasApiKey() ? doEnrich() : setShowNutriManual(true)}>
                <Icon name="sparkles" size={15} /> {hasApiKey() ? 'Enrichir (IA)' : 'Saisie manuelle'}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="macro-row">
              <div className="macro-stat">
                <b>{n.perServing.kcal}</b><span>kcal</span>
              </div>
              <div className="macro-stat">
                <b>{n.perServing.protein} g</b><span>protéines</span>
              </div>
              <div className="macro-stat">
                <b>{n.perServing.carbs} g</b><span>glucides</span>
              </div>
              <div className="macro-stat">
                <b>{n.perServing.fat} g</b><span>lipides</span>
              </div>
            </div>
            <p className="macro-note">
              Par portion de {recipe.portions} ·{' '}
              {n.per100g && `100 g : ${n.per100g.kcal} kcal · P${n.per100g.protein} · G${n.per100g.carbs} · L${n.per100g.fat} · `}
              {n.source === 'ai' ? 'Estimé par IA' : 'Saisi manuellement'}
            </p>

            {tone && (
              <div className="nutri-score">
                <div className="nutri-score__ring" style={{ color: tone.color }}>
                  <svg viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--line)" strokeWidth="2" />
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke={tone.color} strokeWidth="2.4"
                      strokeDasharray={`${n.healthScore} ${100 - n.healthScore}`} strokeLinecap="round"
                      style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
                  </svg>
                  <span className="nutri-score__val" style={{ color: tone.color }}>{n.healthScore}</span>
                </div>
                <div>
                  <div className="nutri-score__label">{tone.label}</div>
                  {n.healthNote && <p className="nutri-score__note">{n.healthNote}</p>}
                </div>
              </div>
            )}

            {Array.isArray(n.adaptations) && n.adaptations.length > 0 && (
              <div className="adaptations" style={{ marginTop: 'var(--space-s)' }}>
                <div className="eyebrow">Adaptations saines proposées</div>
                {n.adaptations.map((a, i) => (
                  <div key={i} className="adapt-row">
                    <span className="adapt-row__from">{a.from}</span>
                    <Icon name="arrowRight" size={14} />
                    <span className="adapt-row__to">{a.to}</span>
                    {a.reason && <span className="adapt-row__reason">{a.reason}</span>}
                    {isOwner && (
                      <button className="btn btn--ghost btn--sm" style={{ marginLeft: 'auto' }} onClick={() => doCreateVariant(a)} title="Créer la variante">
                        <Icon name="plus" size={15} />
                      </button>
                    )}
                  </div>
                ))}
                {isOwner && (
                  <button className="btn btn--secondary btn--sm" style={{ marginTop: 'var(--space-xs)' }} onClick={doCreateFullVariant}>
                    <Icon name="leaf" size={15} /> Créer la variante saine complète
                  </button>
                )}
              </div>
            )}
            {isOwner && (
              <button className="btn btn--ghost btn--sm" style={{ marginTop: 'var(--space-s)' }} onClick={() => { setNutriForm({ kcal: n.perServing.kcal || '', protein: n.perServing.protein || '', carbs: n.perServing.carbs || '', fat: n.perServing.fat || '' }); setShowNutriManual(true); }}>
                <Icon name="pencil" size={15} /> Modifier les macros
              </button>
            )}
          </>
        )}
      </div>

      {/* ── Saisie manuelle ───────────────────────────────────────────── */}
      {showNutriManual && (
        <div className="overlay" style={{ zIndex: 340 }} onClick={() => setShowNutriManual(false)}>
          <div className="sheet" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="sheet__grab" />
            <div className="sheet__head">
              <div className="page-title" style={{ fontSize: 'var(--step-2)' }}>Macros / portion</div>
              <button className="icon-btn" onClick={() => setShowNutriManual(false)} aria-label="Fermer"><Icon name="x" size={16} /></button>
            </div>
            <div className="sheet__body">
              <div className="macro-inputs">
                <div className="field"><label className="field__label">Calories (kcal)</label><input className="input" type="number" inputMode="decimal" value={nutriForm.kcal} onChange={e => setNutriForm(f => ({ ...f, kcal: e.target.value }))} /></div>
                <div className="field"><label className="field__label">Protéines (g)</label><input className="input" type="number" inputMode="decimal" value={nutriForm.protein} onChange={e => setNutriForm(f => ({ ...f, protein: e.target.value }))} /></div>
                <div className="field"><label className="field__label">Glucides (g)</label><input className="input" type="number" inputMode="decimal" value={nutriForm.carbs} onChange={e => setNutriForm(f => ({ ...f, carbs: e.target.value }))} /></div>
                <div className="field"><label className="field__label">Lipides (g)</label><input className="input" type="number" inputMode="decimal" value={nutriForm.fat} onChange={e => setNutriForm(f => ({ ...f, fat: e.target.value }))} /></div>
              </div>
              <button className="btn btn--primary btn--block" onClick={doManualNutri}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* Proportions */}
      <div className="portions-stepper" style={{ marginTop: 'var(--space-m)' }}>
        <span style={{ color: 'var(--ink-2)', fontSize: 'var(--step--1)', flex: 1, fontWeight: 500 }}>Proportions</span>
        <button className="stepper-btn" onClick={() => changeMult(-1)} aria-label="Moins de portions">−</button>
        <span className="stepper-value">{portions}</span>
        <button className="stepper-btn" onClick={() => changeMult(1)} aria-label="Plus de portions">+</button>
      </div>

      {/* Ingrédients & étapes */}
      <div className="recipe-body">
        <div className="section-title">Ingrédients</div>
        <div className="recipe-bloc">
          <div className="recipe-bloc__body">
            {(recipe.ingredients || []).map((ing, i) => (
              <div className="ing-row" key={i}>
                <span className="ing-row__name">{ing.name}</span>
                <span className="ing-row__qty">{fmtQty(ing.qty)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="section-title">Préparation</div>
        {(recipe.steps || []).map((s, i) => (
          <div className="step-card" key={i}>
            <div className="step-card__counter">{i + 1}</div>
            <div style={{ flex: 1 }}>
              <p className="step-card__text">{s.text}</p>
              {s.timer && (
                <button className="timer-trigger" onClick={() => timerCtx.start(s.timer, `Étape ${i + 1} — ${recipe.name}`)}>
                  <Icon name="timer" size={15} /> Lancer le minuteur ({Math.floor(s.timer / 60)}m {String(s.timer % 60).padStart(2, '0')}s)
                </button>
              )}
            </div>
          </div>
        ))}

        {recipe.notes && (
          <>
            <div className="section-title">Notes</div>
            <div className="notes-bloc">{recipe.notes}</div>
          </>
        )}
      </div>

      {/* ── Ajout au planning ─────────────────────────────────────────── */}
      {showPlanSheet && (
        <AddToPlanSheet
          recipe={recipe}
          onCancel={() => setShowPlanSheet(false)}
          onConfirm={async (opts) => {
            const meal = {
              recipeId: recipe.id,
              name: recipe.name,
              ingredients: recipe.ingredients || [],
              portions: opts.portions,
              omittedIngredients: opts.omittedIngredients,
              qtyOverrides: opts.qtyOverrides,
              macros: macroForMeal(recipe, opts),
            };
            setShowPlanSheet(false);
            await addMealToPlan(opts.day, meal);
          }}
        />
      )}

      {showCooking && (
        <CookingMode
          recipe={recipe}
          ingredients={scaledIngredients}
          portions={portions}
          onClose={() => setShowCooking(false)}
        />
      )}
    </div>
  );
}
