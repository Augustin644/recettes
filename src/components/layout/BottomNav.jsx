import { NavLink, useNavigate } from "react-router-dom";

export default function BottomNav() {
  const navigate = useNavigate();
  return (
    <nav className="bottom-nav">
      <Tab to="/" label="Livres" icon="📚" end />
      <Tab to="/favoris" label="Favoris" icon="❤️" />

      <div className="nav-fab-slot">
        <button className="fab nav-fab" onClick={() => navigate('/ajouter')} aria-label="Ajouter une recette">＋</button>
      </div>

      <Tab to="/planning" label="Planning" icon="📅" />
      <Tab to="/profil" label="Profil" icon="👤" />
    </nav>
  );
}

function Tab({ to, label, icon, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
      <span className="nav-btn__icon">{icon}</span>
      <span className="nav-btn__label">{label}</span>
    </NavLink>
  );
}
