import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import Avatar from "../components/ui/Avatar";
import Icon from "../components/ui/Icon";

export default function ProfilePage() {
  const navigate = useNavigate();
  const {
    user, myProfile, myRecipes, favIds, syncStatus, sportif,
    updateMyProfile, uploadAvatar, logoutUser, addToast,
  } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(myProfile?.displayName || user.displayName || '');
  const [bio, setBio] = useState(myProfile?.bio || '');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const saveIdentity = async () => {
    setSaving(true);
    try {
      await updateMyProfile({
        displayName: name.trim() || 'Utilisateur',
        displayNameLower: (name.trim() || 'utilisateur').toLowerCase(),
        bio: bio.trim(),
      });
      setEditing(false);
      addToast('Profil mis à jour', 'success');
    } catch { addToast('Erreur de mise à jour', 'error'); }
    finally { setSaving(false); }
  };

  const handleAvatar = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { await uploadAvatar(f); addToast('Photo de profil mise à jour', 'success'); }
    catch { addToast('Échec du téléversement', 'error'); }
  };

  const syncPill = syncStatus === 'synced'
    ? <span className="sync-pill sync-pill--ok"><Icon name="check" size={13} /> Synchronisé</span>
    : syncStatus === 'error'
      ? <span className="sync-pill sync-pill--err"><Icon name="x" size={13} /> Déconnecté</span>
      : <span className="sync-pill sync-pill--loading"><Icon name="clock" size={13} /> Liaison…</span>;

  return (
    <div className="app-main" style={{ maxWidth: 680 }}>
      <div className="profile-hero" style={{ padding: 'var(--space-s) 0 var(--space-m)' }}>
        <button onClick={() => fileRef.current?.click()} style={{ background: 'none', border: 'none', cursor: 'pointer' }} aria-label="Changer de photo">
          <Avatar name={myProfile?.displayName || user.displayName} url={myProfile?.avatarURL} size={84} style={{ margin: '0 auto', cursor: 'pointer' }} />
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatar} />

        {editing ? (
          <div style={{ maxWidth: 420, margin: 'var(--space-s) auto 0', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Pseudo" />
            <textarea className="textarea" value={bio} onChange={e => setBio(e.target.value)} placeholder="Quelques mots sur vous…" style={{ minHeight: 70 }} />
            <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
              <button className="btn btn--secondary" style={{ flex: 1 }} onClick={() => setEditing(false)}>Annuler</button>
              <button className="btn btn--primary" style={{ flex: 1 }} disabled={saving} onClick={saveIdentity}>
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="profile-hero__name">{myProfile?.displayName || user.displayName}</h1>
            {myProfile?.bio && <p className="profile-hero__bio">{myProfile.bio}</p>}
            <div style={{ marginTop: 'var(--space-2xs)' }}>{syncPill}</div>
            <button className="btn btn--secondary btn--sm" style={{ marginTop: 'var(--space-xs)' }} onClick={() => setEditing(true)}>
              <Icon name="pencil" size={15} /> Modifier le profil
            </button>
          </>
        )}
      </div>

      <div className="stats-row">
        <div className="stat"><b>{myRecipes.length}</b><span>Recettes</span></div>
        <div className="stat"><b>{favIds.length}</b><span>Favoris</span></div>
        <div className="stat"><b>{sportif?.active ? 'On' : 'Off'}</b><span>Mode sportif</span></div>
      </div>

      <div className="quick-cards" style={{ marginTop: 'var(--space-m)' }}>
        <button className="quick-card" onClick={() => navigate('/')}>
          <span className="quick-card__icon"><Icon name="book" size={22} /></span>
          <span className="quick-card__label">Ma bibliothèque</span>
        </button>
        <button className="quick-card" onClick={() => navigate('/planning')}>
          <span className="quick-card__icon"><Icon name="calendar" size={22} /></span>
          <span className="quick-card__label">Planning repas</span>
        </button>
        <button className="quick-card quick-card--sportif" onClick={() => navigate('/sportif')}>
          <span className="quick-card__icon"><Icon name="dumbbell" size={22} /></span>
          <span className="quick-card__label">{sportif?.active ? 'Mode sportif' : 'Activer le mode sportif'}</span>
        </button>
        <button className="quick-card" onClick={() => navigate('/reglages')}>
          <span className="quick-card__icon"><Icon name="gear" size={22} /></span>
          <span className="quick-card__label">Réglages</span>
        </button>
      </div>

      <button className="btn btn--secondary btn--block" style={{ marginTop: 'var(--space-l)', color: 'var(--danger)' }} onClick={() => logoutUser()}>
        <Icon name="logout" size={17} /> Se déconnecter
      </button>
    </div>
  );
}
